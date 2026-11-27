package com.gestiondocumental.reviews.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.gestiondocumental.documents.dto.request.DecisionRequest;
import com.gestiondocumental.documents.dto.response.DocumentResponse;
import com.gestiondocumental.reviews.service.ReviewService;
import com.gestiondocumental.security.CurrentUser;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/documents")
public class ReviewController {

    private final ReviewService reviewService;
    private final CurrentUser currentUser;

    public ReviewController(ReviewService reviewService, CurrentUser currentUser) {
        this.reviewService = reviewService;
        this.currentUser = currentUser;
    }

    @GetMapping("/review-queue")
    @PreAuthorize("hasRole('APPROVER')")
    public List<DocumentResponse> queue() {
        return reviewService.pendingQueue(currentUser.require());
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasRole('APPROVER')")
    public DocumentResponse approve(@PathVariable Long id,
                                    @Valid @RequestBody DecisionRequest request) {
        return reviewService.approve(id, request, currentUser.require());
    }

    @PostMapping("/{id}/return")
    @PreAuthorize("hasRole('APPROVER')")
    public DocumentResponse returnForChanges(@PathVariable Long id,
                                             @Valid @RequestBody DecisionRequest request) {
        return reviewService.returnForChanges(id, request, currentUser.require());
    }
}
