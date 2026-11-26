package com.gestiondocumental.folders.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.gestiondocumental.folders.entity.Folder;

public interface FolderRepository extends JpaRepository<Folder, Long> {

    List<Folder> findByParentIdOrderByName(Long parentId);

    List<Folder> findByParentIsNullOrderByName();

    List<Folder> findAllByOrderByPathAscNameAsc();

    /** {@code parentId == null} significa raíz; se compara sin distinción de mayúsculas. */
    @Query("""
            select count(f) > 0 from Folder f
            where lower(f.name) = lower(:name)
              and ((:parentId is null and f.parent.id is null)
                   or (:parentId is not null and f.parent.id = :parentId))
            """)
    boolean existsByNameIgnoreCaseAndParentId(@Param("name") String name,
                                              @Param("parentId") Long parentId);
}
